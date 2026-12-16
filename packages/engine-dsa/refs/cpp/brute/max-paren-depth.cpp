int solve(string& s) {
    stack<char> st;
    int best = 0;
    for (char ch : s) {
        if (ch == '(') {
            st.push(ch);
            best = max(best, (int)st.size());
        } else if (ch == ')') st.pop();
    }
    return best;
}
