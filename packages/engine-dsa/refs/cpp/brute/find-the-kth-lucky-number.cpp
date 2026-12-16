string solve(int k) {
    vector<string> list = {"4", "7"};
    size_t head = 0;
    while ((int)list.size() < k) {
        list.push_back(list[head] + "4");
        list.push_back(list[head] + "7");
        head++;
    }
    return list[k - 1];
}
