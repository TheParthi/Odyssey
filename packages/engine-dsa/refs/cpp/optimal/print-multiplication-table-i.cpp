string solve(vector<int>& ns) {
    string out;
    for (size_t i = 0; i < ns.size(); i++) {
        if (i > 0) out += '\n';
        long long multiple = 0;
        for (int k = 1; k <= 10; k++) {
            multiple += ns[i];
            if (k > 1) out += ' ';
            out += to_string(multiple);
        }
    }
    return out;
}
