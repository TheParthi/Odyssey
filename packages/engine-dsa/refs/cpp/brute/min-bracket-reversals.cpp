int solve(string& s) {
    if (s.size() % 2 == 1) return -1;
    vector<char> st;
    for (char ch : s) {
        if (ch == ')' && !st.empty() && st.back() == '(') st.pop_back();
        else st.push_back(ch);
    }
    int open = 0, close = 0;
    for (char ch : st) {
        if (ch == '(') open++;
        else close++;
    }
    return (open + 1) / 2 + (close + 1) / 2;
}
