struct BruteReader4 {
    string file;
    size_t pos = 0;
    int read4(char* buf4) {
        int count = 0;
        while (count < 4 && pos < file.size()) buf4[count++] = file[pos++];
        return count;
    }
};

Result solve(string& file, int n) {
    BruteReader4 reader{file};
    string all;
    char buf4[4];
    int count = 4;
    while (count == 4) {
        count = reader.read4(buf4);
        for (int i = 0; i < count; i++) all += buf4[i];
    }
    string buf;
    int total = 0;
    while (total < n && total < (int)all.size()) {
        buf += all[total];
        total++;
    }
    Result r;
    r.a0 = total;
    r.a1 = buf;
    return r;
}
