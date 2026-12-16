class ArrayModifier {
    vector<int> arr;

public:
    ArrayModifier(const vector<int>& nums) : arr(nums) {}

    void insertAtBeginning(int val) { insertAtPosition(val, 1); }

    void insertAtEnd(int val) { arr.push_back(val); }

    void insertAtPosition(int val, int pos) { arr.insert(arr.begin() + (pos - 1), val); }

    vector<int> getArray() const { return arr; }
};

vector<vector<int>> solve(vector<int>& nums, vector<Op>& ops) {
    ArrayModifier box(nums);
    vector<vector<int>> out;
    for (auto& o : ops) {
        if (o.op == "begin") box.insertAtBeginning(o.a1);
        else if (o.op == "end") box.insertAtEnd(o.a1);
        else box.insertAtPosition(o.a1, o.a2);
        out.push_back(box.getArray());
    }
    return out;
}
