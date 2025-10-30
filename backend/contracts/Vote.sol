// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {FHE, euint32, externalEuint32} from "@fhevm/solidity/lib/FHE.sol";
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title Vote — Privacy-preserving on-chain voting using Zama FHEVM
/// @notice Polls store encrypted vote tallies per option. Anyone can read handles; only allowed addresses can decrypt client-side.
/// @dev    Mirrors the FHE usage from the official template: FHE.fromExternal + FHE.add + FHE.allowThis + FHE.allow.
contract Vote is SepoliaConfig {
    // ============ Events ============
    event PollCreated(uint256 indexed pollId, address indexed creator, string title, uint256 endTime, uint256 optionsCount);
    event Voted(uint256 indexed pollId, address indexed voter, uint256 indexed optionIndex);
    event ResultsHashPublished(uint256 indexed pollId, bytes32 resultsHash);

    // ============ Storage ============
    struct Poll {
        address creator;
        string title;
        string[] options;
        uint256 endTime;
        bool finalized;
        bytes32 resultsHash; // Keccak hash of the off-chain decrypted report
        mapping(uint256 => euint32) optionCounts; // encrypted tallies per option
        mapping(address => bool) hasVoted; // one vote per address
    }

    uint256 private _currentPollId;
    mapping(uint256 => Poll) private _polls;

    // ============ Admin/Creation ============
    function createPoll(
        string calldata title,
        string[] calldata options,
        uint256 endTime
    ) external returns (uint256 pollId) {
        require(bytes(title).length > 0, "title-empty");
        require(options.length >= 2, "need-at-least-2-options");
        require(endTime > block.timestamp, "endTime-in-past");

        pollId = ++_currentPollId;
        Poll storage p = _polls[pollId];
        p.creator = msg.sender;
        p.title = title;
        p.endTime = endTime;
        p.finalized = false;
        for (uint256 i = 0; i < options.length; ++i) {
            p.options.push(options[i]);
            // p.optionCounts[i] is implicitly zero-handle (no initialization required)
        }

        emit PollCreated(pollId, msg.sender, title, endTime, options.length);
    }

    // ============ Voting ============
    /// @notice Cast a vote on a given option using an encrypted input (typically enc(1)).
    /// @param pollId Target poll
    /// @param optionIndex Index within poll options
    /// @param inEnc Encrypted uint32 input handle
    /// @param inputProof FHE input proof produced client-side
    function vote(
        uint256 pollId,
        uint256 optionIndex,
        externalEuint32 inEnc,
        bytes calldata inputProof
    ) external {
        require(pollId > 0 && pollId <= _currentPollId, "invalid-poll");
        Poll storage p = _polls[pollId];
        require(block.timestamp < p.endTime, "poll-ended");
        require(!p.hasVoted[msg.sender], "already-voted");
        require(optionIndex < p.options.length, "bad-option");

        // Convert external encrypted input to internal encrypted value
        euint32 encOne = FHE.fromExternal(inEnc, inputProof);

        // Add to the encrypted counter for the chosen option
        euint32 updated = FHE.add(p.optionCounts[optionIndex], encOne);
        p.optionCounts[optionIndex] = updated;

        // Allow decrypt for this contract (so we can compose further ops) and for creator & voter
        FHE.allowThis(updated);
        FHE.allow(updated, p.creator);
        FHE.allow(updated, msg.sender);

        p.hasVoted[msg.sender] = true;

        emit Voted(pollId, msg.sender, optionIndex);
    }

    // ============ Finalization ============
    /// @notice Publish the off-chain results hash after decrypting the encrypted tallies.
    /// @dev Only poll creator. Can be set once poll has ended.
    function publishResultsHash(uint256 pollId, bytes32 resultsHash) external {
        require(pollId > 0 && pollId <= _currentPollId, "invalid-poll");
        Poll storage p = _polls[pollId];
        require(msg.sender == p.creator, "not-creator");
        require(block.timestamp >= p.endTime, "not-ended");
        p.resultsHash = resultsHash;
        p.finalized = true;
        emit ResultsHashPublished(pollId, resultsHash);
    }

    // ============ Views ============
    function currentPollId() external view returns (uint256) {
        return _currentPollId;
    }

    function getPollMeta(uint256 pollId)
        external
        view
        returns (
            address creator,
            string memory title,
            uint256 endTime,
            bool finalized,
            bytes32 resultsHash,
            uint256 optionsCount
        )
    {
        require(pollId > 0 && pollId <= _currentPollId, "invalid-poll");
        Poll storage p = _polls[pollId];
        return (p.creator, p.title, p.endTime, p.finalized, p.resultsHash, p.options.length);
    }

    function getPollOptions(uint256 pollId) external view returns (string[] memory) {
        require(pollId > 0 && pollId <= _currentPollId, "invalid-poll");
        Poll storage p = _polls[pollId];
        string[] memory opts = new string[](p.options.length);
        for (uint256 i = 0; i < p.options.length; ++i) {
            opts[i] = p.options[i];
        }
        return opts;
    }

    /// @notice Returns the encrypted tally handle for a given option of a poll.
    function getEncryptedOptionCount(uint256 pollId, uint256 optionIndex) external view returns (euint32) {
        require(pollId > 0 && pollId <= _currentPollId, "invalid-poll");
        Poll storage p = _polls[pollId];
        require(optionIndex < p.options.length, "bad-option");
        return p.optionCounts[optionIndex];
    }

    function hasVoted(uint256 pollId, address user) external view returns (bool) {
        require(pollId > 0 && pollId <= _currentPollId, "invalid-poll");
        return _polls[pollId].hasVoted[user];
    }
}


