string solve(string& s) {
    vector<string> stack;
    for (int i = (int)s.size() - 1; i >= 0; i--) {
        char ch = s[i];
        if (ch >= 'a' && ch <= 'z') {
            stack.push_back(string(1, ch));
        } else {
            string left = stack.back();
            stack.pop_back();
            string right = stack.back();
            stack.pop_back();
            stack.push_back("(" + left + ch + right + ")");
        }
    }
    return stack.back();
}
