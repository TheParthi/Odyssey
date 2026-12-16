string solve(int age) {
    string label = "Teen";
    for (int year = 0; year <= age; year++) {
        if (year == 18) label = "Adult";
    }
    return label;
}
