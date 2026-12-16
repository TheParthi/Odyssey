string solve(string& expression) {
    string st;
    for (int i = (int)expression.size() - 1; i >= 0; i--) {
        char c = expression[i];
        if (!st.empty() && st.back() == '?') {
            st.pop_back();
            char yes = st.back(); st.pop_back();
            st.pop_back();
            char no = st.back(); st.pop_back();
            st.push_back(c == 'T' ? yes : no);
        } else st.push_back(c);
    }
    return string(1, st[0]);
}
