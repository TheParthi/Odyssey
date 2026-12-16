static int calcRank(char c) { return c == '+' || c == '-' ? 1 : 2; }

static void calcReduce(vector<long long>& nums, vector<char>& ops) {
    long long b = nums.back(); nums.pop_back();
    long long a = nums.back(); nums.pop_back();
    char op = ops.back(); ops.pop_back();
    nums.push_back(op == '+' ? a + b : op == '-' ? a - b : op == '*' ? a * b : a / b);
}

int solve(string& s) {
    vector<long long> nums;
    vector<char> ops;
    size_t i = 0, n = s.size();
    while (i < n) {
        char ch = s[i];
        if (isdigit((unsigned char)ch)) {
            long long v = 0;
            while (i < n && isdigit((unsigned char)s[i])) v = v * 10 + (s[i++] - '0');
            nums.push_back(v);
            continue;
        }
        if (ch == '(') ops.push_back(ch);
        else if (ch == ')') {
            while (ops.back() != '(') calcReduce(nums, ops);
            ops.pop_back();
        } else if (ch == '+' || ch == '-' || ch == '*' || ch == '/') {
            while (!ops.empty() && ops.back() != '(' && calcRank(ops.back()) >= calcRank(ch)) calcReduce(nums, ops);
            ops.push_back(ch);
        }
        i++;
    }
    while (!ops.empty()) calcReduce(nums, ops);
    return (int)nums[0];
}
