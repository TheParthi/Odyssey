struct HeapStudent {
    int* ptr;
    HeapStudent(int value) : ptr(new int(value)) {}
    ~HeapStudent() { delete ptr; }
};

int solve(int a) {
    HeapStudent s(a);
    return *s.ptr;
}
