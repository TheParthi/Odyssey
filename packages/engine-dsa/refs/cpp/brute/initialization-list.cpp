struct AgeHolder {
    int age;
    AgeHolder(int value) { age = 0; age = value; }
};

Result solve(int a) {
    AgeHolder h(a);
    Result s;
    s.age = h.age;
    return s;
}
