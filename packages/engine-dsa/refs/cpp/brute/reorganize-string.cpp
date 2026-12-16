string solve(string& s) {
    string chars(s);
    sort(chars.begin(), chars.end());
    vector<bool> used(chars.size(), false);
    string out;
    function<bool()> place = [&]() -> bool {
        if (out.size() == chars.size()) return true;
        for (size_t i = 0; i < chars.size(); i++) {
            if (used[i] || (!out.empty() && chars[i] == out.back())) continue;
            if (i > 0 && chars[i] == chars[i - 1] && !used[i - 1]) continue;
            used[i] = true;
            out += chars[i];
            if (place()) return true;
            out.pop_back();
            used[i] = false;
        }
        return false;
    };
    return place() ? out : "";
}
