struct StudentInit {
    int age;
    StudentInit(int value) : age(value) {}
};

Result solve(int a) {
    StudentInit st(a);
    Result s;
    s.age = st.age;
    return s;
}
