string solve(string& s, int k) {
    string out;
    unordered_map<char, int> last;
    for (char c : s) {
        auto it = last.find(c);
        if (it != last.end() && (int)out.size() - it->second <= k) continue;
        last[c] = out.size();
        out += c;
    }
    return out;
}
