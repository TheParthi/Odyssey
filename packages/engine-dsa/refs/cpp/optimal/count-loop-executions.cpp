vector<int> solve(vector<Query>& queries) {
    vector<int> out;
    for (auto& q : queries) {
        long long n = q.a1;
        long long bits = 0;
        for (long long t = n; t > 0; t >>= 1) bits++;
        long long v;
        if (q.op == "A") v = n;
        else if (q.op == "B") v = n * (n + 1) / 2;
        else if (q.op == "C") v = bits;
        else v = n * bits;
        out.push_back((int)v);
    }
    return out;
}
