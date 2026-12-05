// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import "@openzeppelin/contracts@5.0.2/access/Ownable.sol";
import "@openzeppelin/contracts@5.0.2/utils/ReentrancyGuard.sol";

/// @notice Simulation only. The administrator supplies the measured value.
contract NexAssureDemo is Ownable, ReentrancyGuard {
    enum State { Open, Triggered, Closed }
    enum Policy { None, Insured, Paid }
    State public state;
    uint256 public immutable premium;
    uint256 public immutable payout;
    uint256 public immutable threshold;
    uint256 public measurement;
    uint256 public reserved;
    mapping(address => Policy) public policies;
    address[] public subscribers;
    event Funded(address indexed actor, uint256 amount);
    event Subscribed(address indexed actor, uint256 amount);
    event Resolved(address indexed actor, uint256 measurement, bool triggered);
    event Paid(address indexed actor, uint256 amount);
    event SurplusWithdrawn(address indexed actor, uint256 amount);

    constructor(uint256 p, uint256 amount, uint256 limit) Ownable(msg.sender) {
        require(p > 0 && amount > p && limit > 0, "Invalid terms");
        premium = p; payout = amount; threshold = limit;
    }
    function fund() external payable onlyOwner {
        require(msg.value > 0, "Zero deposit");
        emit Funded(msg.sender, msg.value);
    }
    function subscribe() external payable {
        require(state == State.Open && policies[msg.sender] == Policy.None, "Unavailable policy");
        require(msg.value == premium, "Incorrect premium");
        require(address(this).balance >= reserved + payout, "Reserve insufficient");
        policies[msg.sender] = Policy.Insured;
        reserved += payout;
        subscribers.push(msg.sender);
        emit Subscribed(msg.sender, msg.value);
    }
    function resolve(uint256 observed) external onlyOwner {
        require(state == State.Open, "Already resolved");
        measurement = observed;
        bool hit = observed >= threshold;
        state = hit ? State.Triggered : State.Closed;
        if (!hit) reserved = 0;
        emit Resolved(msg.sender, observed, hit);
    }
    function claim() external nonReentrant {
        require(state == State.Triggered && policies[msg.sender] == Policy.Insured, "No payable claim");
        policies[msg.sender] = Policy.Paid;
        reserved -= payout;
        (bool ok,) = payable(msg.sender).call{value: payout}("");
        require(ok, "Payment failed");
        emit Paid(msg.sender, payout);
    }
    function withdrawSurplus(uint256 amount) external onlyOwner nonReentrant {
        require(state != State.Open && amount > 0 && amount <= address(this).balance - reserved, "Unavailable surplus");
        (bool ok,) = payable(msg.sender).call{value: amount}("");
        require(ok, "Payment failed");
        emit SurplusWithdrawn(msg.sender, amount);
    }
    function subscriberCount() external view returns (uint256) { return subscribers.length; }
}
