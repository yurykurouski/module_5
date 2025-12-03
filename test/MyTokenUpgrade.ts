import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { network } from "hardhat";
import { parseEther, encodeFunctionData } from "viem";

describe("MyToken Upgrade", async function () {
    const { viem } = await network.connect();
    const [owner, otherAccount] = await viem.getWalletClients();

    it("Should deploy V1, interact, upgrade to V2, and verify state", async function () {
        // 1. Deploy V1 Implementation
        const myTokenV1Impl = await viem.deployContract("MyTokenV1");

        // 2. Deploy Proxy
        const initializeData = encodeFunctionData({
            abi: myTokenV1Impl.abi,
            functionName: "initialize",
            args: [owner.account.address],
        });

        const proxy = await viem.deployContract("MyProxy", [myTokenV1Impl.address, initializeData]);

        // Create a contract instance for the proxy, treating it as MyTokenV1
        const myTokenV1 = await viem.getContractAt("MyTokenV1", proxy.address);

        // 3. Interact with V1
        // Check initial balance
        const initialBalance = await myTokenV1.read.balanceOf([owner.account.address]);
        assert.equal(initialBalance, parseEther("1000000")); // 1M tokens

        // Transfer tokens
        await myTokenV1.write.transfer([otherAccount.account.address, parseEther("100")]);

        const ownerBalanceAfter = await myTokenV1.read.balanceOf([owner.account.address]);
        const otherBalanceAfter = await myTokenV1.read.balanceOf([otherAccount.account.address]);

        assert.equal(ownerBalanceAfter, parseEther("999900"));
        assert.equal(otherBalanceAfter, parseEther("100"));

        // 4. Deploy V2 Implementation
        const myTokenV2Impl = await viem.deployContract("MyTokenV2");

        // 5. Upgrade Proxy to V2
        // Call upgradeToAndCall on the proxy (via UUPS interface on the implementation)
        await myTokenV1.write.upgradeToAndCall([myTokenV2Impl.address, "0x"]);

        // 6. Validate Upgrade
        const myTokenV2 = await viem.getContractAt("MyTokenV2", proxy.address);

        // Check version
        const version = await myTokenV2.read.version();
        assert.equal(version, "V2");

        // Check balances (state preservation)
        const ownerBalanceV2 = await myTokenV2.read.balanceOf([owner.account.address]);
        const otherBalanceV2 = await myTokenV2.read.balanceOf([otherAccount.account.address]);

        assert.equal(ownerBalanceV2, parseEther("999900"));
        assert.equal(otherBalanceV2, parseEther("100"));
    });
});
