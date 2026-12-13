// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract RomeBoard {
    struct Message {
        address user;
        string text;
        uint256 timestamp;
    }

    Message[] private messages;
    mapping(address => uint256) public messageCount;

    event NewMessage(address indexed user, string text, uint256 timestamp);

    function postMessage(string calldata _text) external {
        require(bytes(_text).length > 0, "Empty message");
        require(bytes(_text).length <= 280, "Message too long");
        messages.push(Message(msg.sender, _text, block.timestamp));
        messageCount[msg.sender] += 1;
        emit NewMessage(msg.sender, _text, block.timestamp);
    }

    function getMessages() external view returns (Message[] memory) {
        return messages;
    }

    function totalMessages() external view returns (uint256) {
        return messages.length;
    }
}
