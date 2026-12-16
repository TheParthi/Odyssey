struct PlainStudent {
    int* ptr;
    PlainStudent(int value) : ptr(new int(value)) {}
};

int solve(int a) {
    PlainStudent s(a);
    int printed = *s.ptr;
    delete s.ptr;
    s.ptr = nullptr;
    return printed;
}
