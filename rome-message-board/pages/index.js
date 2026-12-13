import Head from 'next/head';
import MessageBoard from "../components/MessageBoard";

export default function Home() {
  return (
    <>
      <Head>
        <title>Rome Board</title>
        <meta name="description" content="Decentralized message board on Rome Hadrian testnet" />
        <meta property="og:title" content="Rome Board" />
        <meta property="og:description" content="Leave a message on-chain on Rome Protocol" />
      </Head>

      <MessageBoard />
    </>
  );
}
