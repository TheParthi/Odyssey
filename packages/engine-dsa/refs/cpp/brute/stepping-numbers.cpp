vector<int> solve(int low, int high) {
    vector<int> result;
    for (long long v = low; v <= high; v++) {
        long long x = v / 10, last = v % 10;
        bool ok = true;
        while (x > 0 && ok) { ok = llabs(x % 10 - last) == 1; last = x % 10; x /= 10; }
        if (ok) result.push_back((int)v);
    }
    return result;
}
