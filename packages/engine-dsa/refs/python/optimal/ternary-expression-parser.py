def solve(expression: str) -> str:
    st = []
    for c in reversed(expression):
        if st and st[-1] == "?":
            st.pop()
            yes = st.pop()
            st.pop()
            no = st.pop()
            st.append(yes if c == "T" else no)
        else:
            st.append(c)
    return st[0]
