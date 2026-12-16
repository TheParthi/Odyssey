string solve(string& s) {
    vector<string> stack;
    for (int i = 0; i < (int)s.size(); i++) {
        char ch = s[i];
        if (ch >= 'a' && ch <= 'z') {
            stack.push_back(string(1, ch));
        } else {
            string right = stack.back();
            stack.pop_back();
            string left = stack.back();
            stack.pop_back();
            stack.push_back("(" + left + ch + right + ")");
        }
    }
    return stack.back();
}
