string solve(string s) {
    const char* codes[] = {"000", "001", "010", "011", "100", "101", "110", "111"};
    string out;
    for (char c : s) out += codes[c - '0'];
    return out;
}
