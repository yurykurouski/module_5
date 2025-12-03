import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const MyTokenModule = buildModule("MyTokenModule", (m) => {
    const deployer = m.getAccount(0);

    const myTokenV1 = m.contract("MyTokenV1");

    const initializeData = m.encodeFunctionCall(myTokenV1, "initialize", [deployer]);

    const proxy = m.contract("MyProxy", [myTokenV1, initializeData]);

    const myToken = m.contractAt("MyTokenV1", proxy, {
        id: "MyTokenV1Proxy",
    });

    return { myToken, proxy, myTokenV1 };
});

export default MyTokenModule;
