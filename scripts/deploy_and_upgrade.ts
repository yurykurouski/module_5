import { parseEther } from "viem";
import hre from "hardhat";

async function main() {
    const { viem } = await hre.network.connect();

    const [deployer] = await viem.getWalletClients();
    const publicClient = await viem.getPublicClient();

    // 1. Deploy V1
    const myTokenV1Impl = await viem.deployContract("MyTokenV1");

    // Encode initialization data
    const MyTokenV1Artifact = await hre.artifacts.readArtifact("MyTokenV1");
    const { encodeFunctionData } = await import("viem");

    const initData = encodeFunctionData({
        abi: MyTokenV1Artifact.abi,
        functionName: "initialize",
        args: [deployer.account.address],
    });

    const proxy = await viem.deployContract("MyProxy", [myTokenV1Impl.address, initData]);

    // 2. Interact with V1
    const myTokenV1 = await viem.getContractAt("MyTokenV1", proxy.address);

    const balanceBefore = await myTokenV1.read.balanceOf([deployer.account.address]);
    console.log("Initial Balance (V1):", balanceBefore.toString());

    // transfer to a random address to test state persistence
    const randomAddress = "0x1234567890123456789012345678901234567890";
    const transferTxHash = await myTokenV1.write.transfer([randomAddress, parseEther("50")]);
    await publicClient.waitForTransactionReceipt({ hash: transferTxHash });

    // 3. Deploy V2
    const myTokenV2Impl = await viem.deployContract("MyTokenV2");

    // 4. Upgrade Proxy
    const upgradeTxHash = await myTokenV1.write.upgradeToAndCall([myTokenV2Impl.address, "0x"]);

    await publicClient.waitForTransactionReceipt({ hash: upgradeTxHash });
    console.log("Upgrade confirmed!");

    // 5. Verify V2
    const myTokenV2 = await viem.getContractAt("MyTokenV2", proxy.address);

    const version = await myTokenV2.read.version();
    console.log("Contract version after upgrade:", version);

    const balanceAfter = await myTokenV2.read.balanceOf([deployer.account.address]);
    console.log("Deployer Balance (V2):", balanceAfter.toString());

    const randomBalance = await myTokenV2.read.balanceOf([randomAddress]);
    console.log("Random Address Balance (V2):", randomBalance.toString());
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
