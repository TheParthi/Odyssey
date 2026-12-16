struct CalcTok {
    bool isNum;
    long long v;
    char op;
};

static long long calcFlat(const vector<CalcTok>& part) {
    vector<long long> terms = {part[0].v};
    for (size_t j = 1; j + 1 < part.size(); j += 2) {
        char op = part[j].op;
        long long x = part[j + 1].v;
        if (op == '*') terms.back() *= x;
        else if (op == '/') terms.back() /= x;
        else if (op == '+') terms.push_back(x);
        else terms.push_back(-x);
    }
    long long sum = 0;
    for (long long term : terms) sum += term;
    return sum;
}

int solve(string& s) {
    vector<CalcTok> t;
    for (size_t i = 0; i < s.size();) {
        char c = s[i];
        if (isdigit((unsigned char)c)) {
            long long v = 0;
            while (i < s.size() && isdigit((unsigned char)s[i])) v = v * 10 + (s[i++] - '0');
            t.push_back({true, v, 0});
            continue;
        }
        if (string("+-*/()").find(c) != string::npos) t.push_back({false, 0, c});
        i++;
    }
    while (true) {
        int close = -1;
        for (int k = 0; k < (int)t.size(); k++)
            if (!t[k].isNum && t[k].op == ')') { close = k; break; }
        if (close == -1) break;
        int open = close;
        while (t[open].isNum || t[open].op != '(') open--;
        long long inner = calcFlat(vector<CalcTok>(t.begin() + open + 1, t.begin() + close));
        vector<CalcTok> next(t.begin(), t.begin() + open);
        next.push_back({true, inner, 0});
        next.insert(next.end(), t.begin() + close + 1, t.end());
        t = next;
    }
    return (int)calcFlat(t);
}
