import { network } from "hardhat";

async function main() {
    const { viem } = await network.connect();
    const publicClient = await viem.getPublicClient();
    const [account] = await viem.getWalletClients();

    const address = account.account.address;
    const balance = await publicClient.getBalance({ address });

    console.log(`\nAccount: ${address}`);
    console.log(`Balance: ${balance} wei`);
    console.log(`Balance: ${Number(balance) / 1e18} ETH\n`);

    if (balance === 0n) {
        console.log("⚠️  Account has no funds. Please get testnet ETH from a faucet.");
    } else {
        console.log("✅ Account has funds and is ready for deployment!");
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
