struct Street {
    vector<int> doors; int at = 0;
    bool isDoorOpen() { return doors[at] == 1; }
    void openDoor() { doors[at] = 1; }
    void closeDoor() { doors[at] = 0; }
    void moveRight() { at = (at + 1) % doors.size(); }
};

int solve(vector<int>& doors, int k) {
    Street s{doors};
    for (int i = 0; i < k; i++) { s.closeDoor(); s.moveRight(); }
    s.openDoor();
    s.moveRight();
    int count = 1;
    while (!s.isDoorOpen()) { count++; s.moveRight(); }
    return count;
}
