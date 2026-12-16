vector<double> solve(int size, vector<int>& stream) {
    vector<long long> buf(size, 0);
    int pos = 0, count = 0;
    long long sum = 0;
    vector<double> out;
    for (int v : stream) {
        sum += v - buf[pos];
        buf[pos] = v;
        pos = (pos + 1) % size;
        count = min(count + 1, size);
        out.push_back((double)sum / count);
    }
    return out;
}
