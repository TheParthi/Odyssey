string solve(vector<int>& ns) {
    string out;
    for (size_t t = 0; t < ns.size(); t++) {
        if (t) out += "\n";
        for (int k = 1; k <= 10; k++) {
            long long value = 0;
            for (int r = 0; r < k; r++) value += ns[t];
            if (k > 1) out += " ";
            out += to_string(value);
        }
    }
    return out;
}
