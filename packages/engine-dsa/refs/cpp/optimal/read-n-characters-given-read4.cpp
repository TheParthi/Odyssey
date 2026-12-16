struct Reader4 {
    string file;
    size_t pos = 0;
    int read4(char* buf4) {
        int count = 0;
        while (count < 4 && pos < file.size()) buf4[count++] = file[pos++];
        return count;
    }
};

Result solve(string& file, int n) {
    Reader4 reader{file};
    string buf;
    char buf4[4];
    int total = 0;
    while (total < n) {
        int count = reader.read4(buf4);
        int take = min(count, n - total);
        for (int i = 0; i < take; i++) { buf += buf4[i]; total++; }
        if (count < 4) break;
    }
    Result r;
    r.a0 = total;
    r.a1 = buf;
    return r;
}
