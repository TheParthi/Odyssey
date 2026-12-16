string solve(string& s) {
    string e = s;
    while (e.find(']') != string::npos) {
        size_t close = e.find(']');
        size_t open = e.rfind('[', close);
        size_t d = open;
        while (d > 0 && e[d - 1] >= '0' && e[d - 1] <= '9') d--;
        int k = stoi(e.substr(d, open - d));
        string inner = e.substr(open + 1, close - open - 1);
        string rep;
        for (int r = 0; r < k; r++) rep += inner;
        e = e.substr(0, d) + rep + e.substr(close + 1);
    }
    return e;
}
