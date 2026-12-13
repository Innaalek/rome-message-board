import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";

// !!! ПОСЛЕ ДЕПЛОЯ ВСТАВЬ СЮДА АДРЕСА СВОИХ КОНТРАКТОВ !!!
const CONTRACTS = {
  hadrian: "0x86dFf514999A917b52C5a3C487Dfd99079EA2e39", // тестнет
  rubicon: "0x0000000000000000000000000000000000000000", // мейннет
};

const NETWORKS = {
  hadrian: {
    label: "Hadrian Testnet",
    contract: () => CONTRACTS.hadrian,
    rpc: "https://hadrian.testnet.romeprotocol.xyz",
    chainIdHex: "0x30D4A",
    chainIdDecimal: 200010,
    chainName: "Rome Hadrian Testnet",
    currency: "USDC",
  },
  rubicon: {
    label: "Rubicon Mainnet",
    contract: () => CONTRACTS.rubicon,
    rpc: "https://rubicon.mainnet.romeprotocol.xyz",
    chainIdHex: "0x1D63", // 7531
    chainIdDecimal: 7531,
    chainName: "Rome Rubicon",
    currency: "USDC",
  },
};

const abi = [
  "function postMessage(string calldata _text) external",
  "function getMessages() external view returns (tuple(address user, string text, uint256 timestamp)[])",
  "function totalMessages() external view returns (uint256)",
  "function messageCount(address) external view returns (uint256)"
];

export default function MessageBoard() {
  const [networkKey, setNetworkKey] = useState("hadrian");
  const network = NETWORKS[networkKey];
  const contractAddress = network.contract();

  const [userAddress, setUserAddress] = useState("");
  const [messagesList, setMessagesList] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [myCount, setMyCount] = useState(0);
  const [isSending, setIsSending] = useState(false);
  const [text, setText] = useState("");
  const [logs, setLogs] = useState([]);

  const addLog = useCallback((msg) => {
    const time = new Date().toLocaleTimeString();
    setLogs(prev => [`[${time}] ${msg}`, ...prev]);
    console.log(msg);
  }, []);

  useEffect(() => {
    loadMessages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [networkKey]);

  const getProvider = () => {
    if (typeof window !== "undefined" && window.ethereum) {
      return new ethers.BrowserProvider(window.ethereum);
    }
    return null;
  };

    const checkNetwork = async (provider) => {
    const net = await provider.getNetwork();
    if (Number(net.chainId) !== network.chainIdDecimal) {
      addLog("Switching network...");
      try {
        await provider.send("wallet_switchEthereumChain", [{ chainId: network.chainIdHex }]);
      } catch (e) {
        // любая ошибка переключения (сети нет в кошельке) -> добавляем сеть
        await addNetworkToWallet();
      }
    }
  };

  const addNetworkToWallet = async () => {
    await getProvider().send("wallet_addEthereumChain", [{
      chainId: network.chainIdHex,
      chainName: network.chainName,
      rpcUrls: [network.rpc],
      nativeCurrency: { name: network.currency, symbol: network.currency, decimals: 18 },
    }]);
  };

  async function connectWallet() {
    try {
      const provider = getProvider();
      if (!provider) {
        alert("MetaMask not found!");
        return;
      }
      addLog("Connecting...");
      const accounts = await provider.send("eth_requestAccounts", []);
      if (!accounts[0]) return;

      try {
        await checkNetwork(provider);
      } catch (error) {
        if (error.code === 4902 || error.error?.code === 4902) {
          await addNetworkToWallet();
        } else {
          throw error;
        }
      }

      setUserAddress(accounts[0]);
      addLog("Connected: " + accounts[0].slice(0, 6));
      loadMessages();
    } catch (error) {
      addLog("Error: " + error.message);
      if (error.message.includes("Already processing") || error.code === -32002) {
        alert("Посмотрите на иконку MetaMask! Там висит запрос на подключение.");
      } else {
        alert("Connection Error: " + error.message);
      }
    }
  }

  async function loadMessages() {
    try {
      const provider = new ethers.JsonRpcProvider(network.rpc);
      const contract = new ethers.Contract(contractAddress, abi, provider);
      const rawMessages = await contract.getMessages();
      const total = await contract.totalMessages();

      const items = rawMessages.map(msg => ({
        from: msg.user,
        text: msg.text,
        time: new Date(Number(msg.timestamp) * 1000).toLocaleString()
      })).reverse();

      setMessagesList(items);
      setTotalCount(Number(total));
    } catch (error) { console.error(error); }
  }

  async function handlePublish() {
    if (!userAddress) {
      await connectWallet();
      return;
    }

    try {
      setIsSending(true);
      const provider = getProvider();
      await checkNetwork(provider);

      const signer = await provider.getSigner();
      const contract = new ethers.Contract(contractAddress, abi, signer);

      const tx = await contract.postMessage(text, { gasLimit: 500000 });
      addLog("Tx sent: " + tx.hash.slice(0, 10) + "...");

      setText("");
      setMessagesList([{ from: userAddress, text: text, time: "Pending..." }, ...messagesList]);

      try {
        await tx.wait();
      } catch (e) {
        await new Promise(r => setTimeout(r, 5000));
      }

      setIsSending(false);
      addLog("Confirmed!");
      await loadMessages();

      if (userAddress) {
        const readProvider = new ethers.JsonRpcProvider(network.rpc);
        const readContract = new ethers.Contract(contractAddress, abi, readProvider);
        setMyCount(Number(await readContract.messageCount(userAddress)));
      }
    } catch (err) {
      setIsSending(false);
      addLog("Error: " + err.message);
      alert("Error sending: " + err.message);
    }
  }

  const switchNetwork = (key) => {
    setNetworkKey(key);
    setMyCount(0);
  };

  return (
    <div style={{ padding: "20px", maxWidth: "600px", margin: "0 auto", fontFamily: "sans-serif", paddingBottom: "100px" }}>
      <h2 style={{textAlign: "center"}}>Rome Board</h2>
      <p style={{textAlign: "center", color: "#666", fontSize: "14px"}}>
        Message board on Rome Protocol. Every message is an on-chain transaction.
      </p>

      <div style={{textAlign: "center", marginBottom: 20}}>
        <div style={{display: "inline-flex", border: "1px solid #ccc", borderRadius: "10px", overflow: "hidden"}}>
          {Object.keys(NETWORKS).map((key) => (
            <button
              key={key}
              onClick={() => switchNetwork(key)}
              style={{
                padding: "8px 16px",
                border: "none",
                cursor: "pointer",
                background: networkKey === key ? "#6B2D8B" : "white",
                color: networkKey === key ? "white" : "#333",
                fontSize: "13px",
              }}
            >
              {NETWORKS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div style={{textAlign: "center", marginBottom: 20}}>
        {!userAddress ? (
          <button
            onClick={connectWallet}
            style={{padding: "12px 24px", background: "#6B2D8B", color: "white", border: "none", borderRadius: "10px", fontSize: "16px", cursor: "pointer"}}
          >
             Connect Wallet
          </button>
        ) : (
          <div>
             <div style={{color: "green", fontWeight: "bold"}}>Connected: {userAddress.slice(0,6)}...</div>
             <div style={{fontSize: "12px", color: "#888"}}>Your messages: {myCount} | Total on board: {totalCount}</div>
          </div>
        )}
      </div>

      <div style={{marginBottom: "20px"}}>
        <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write message..."
            rows={3}
            style={{width: "100%", padding: 10, marginBottom: 10}}
        />
        <button
            onClick={handlePublish}
            disabled={isSending || !text}
            style={{width: "100%", padding: "12px", background: isSending ? "#999" : "#333", color: "white", border: "none", cursor: isSending ? "default" : "pointer"}}
        >
            {isSending ? "Publishing..." : "Publish"}
        </button>
      </div>

      <div>
        {messagesList.length === 0 && (
          <div style={{color: "#999", textAlign: "center", padding: "20px"}}>No messages yet. Be the first!</div>
        )}
        {messagesList.map((m, i) => (
            <div key={i} style={{borderBottom: "1px solid #eee", padding: "10px 0"}}>
                <div style={{fontSize: "16px"}}>{m.text}</div>
                <small style={{color: "#888"}}>{m.from.slice(0,6)}... | {m.time}</small>
            </div>
        ))}
      </div>

      <div style={{marginTop: 20, fontSize: 10, color: "#999", fontFamily: "monospace"}}>
        {logs[0]}
      </div>
    </div>
  );
}
