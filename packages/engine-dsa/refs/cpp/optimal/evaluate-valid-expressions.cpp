int solve(string& expression) {
    vector<string> ops;
    vector<long long> vals;
    size_t i = 0, n = expression.size();
    while (i < n) {
        char c = expression[i];
        if (c >= 'a' && c <= 'z') { ops.push_back(expression.substr(i, 3)); i += 4; }
        else if (c == ',') i++;
        else if (c == ')') {
            long long b = vals.back(); vals.pop_back();
            long long a = vals.back(); vals.pop_back();
            string op = ops.back(); ops.pop_back();
            vals.push_back(op == "add" ? a + b : op == "sub" ? a - b : op == "mul" ? a * b : a / b);
            i++;
        } else {
            size_t j = i + 1;
            while (j < n && isdigit((unsigned char)expression[j])) j++;
            vals.push_back(stoll(expression.substr(i, j - i)));
            i = j;
        }
    }
    return (int)vals[0];
}
