string solve(string& status) {
    unordered_map<string, string> messages = {{"OK", "Success"}, {"ERROR", "Failure"}, {"PENDING", "Waiting"}};
    auto it = messages.find(status);
    if (it != messages.end()) return it->second;
    return "Unknown";
}
