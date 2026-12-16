string solve(int size, vector<Op>& ops) {
    vector<int> mem(size, -1);
    string out;
    bool firstLine = true;
    auto emit = [&](const string& s) { if (!firstLine) out += "\n"; out += s; firstLine = false; };
    for (auto& o : ops) {
        int n = o.n;
        if (o.kind == "alloc") {
            int run = 0, at = -1;
            for (int i = 0; i < size; i++) {
                run = mem[i] == -1 ? run + 1 : 0;
                if (run == n) { at = i - n + 1; break; }
            }
            if (at == -1) { emit("null"); continue; }
            for (int i = at; i < at + n; i++) mem[i] = at;
            emit(to_string(at));
            continue;
        }
        if (n < 0 || n >= size || mem[n] != n) { emit("invalid"); continue; }
        for (int i = n; i < size && mem[i] == n; i++) mem[i] = -1;
        emit("ok");
    }
    return out;
}
