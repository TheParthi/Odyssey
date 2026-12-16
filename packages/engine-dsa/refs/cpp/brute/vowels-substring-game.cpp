bool solve(string& s) {
    unordered_map<string, bool> memo;
    function<bool(const string&, bool)> wins = [&](const string& t, bool alice) -> bool {
        string key = (alice ? "A:" : "B:") + t;
        auto it = memo.find(key);
        if (it != memo.end()) return it->second;
        bool result = false;
        for (size_t i = 0; i < t.size() && !result; i++) {
            int vowels = 0;
            for (size_t j = i; j < t.size() && !result; j++) {
                if (string("aeiou").find(t[j]) != string::npos) vowels++;
                if (vowels % 2 == (alice ? 1 : 0)) result = !wins(t.substr(0, i) + t.substr(j + 1), !alice);
            }
        }
        memo[key] = result;
        return result;
    };
    return wins(s, true);
}
