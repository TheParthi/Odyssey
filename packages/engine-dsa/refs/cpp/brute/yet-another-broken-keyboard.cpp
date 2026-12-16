int solve(string& s, vector<string>& keys) {
    set<char> ok;
    for (auto& k : keys) if (!k.empty()) ok.insert(k[0]);
    int count = 0;
    for (size_t i = 0; i < s.size(); i++)
        for (size_t j = i; j < s.size(); j++) {
            bool typeable = true;
            for (size_t p = i; p <= j; p++) if (!ok.count(s[p])) typeable = false;
            if (typeable) count++;
        }
    return count;
}
