struct BruteStreet {
    vector<int> doors; int at = 0;
    bool isDoorOpen() { return doors[at] == 1; }
    void openDoor() { doors[at] = 1; }
    void closeDoor() { doors[at] = 0; }
    void moveRight() { at = (at + 1) % (int)doors.size(); }
    void moveLeft() { at = (at + (int)doors.size() - 1) % (int)doors.size(); }
};

int solve(vector<int>& doors, int k) {
    BruteStreet street{doors};
    for (int step = 0; step < k; step++) { street.closeDoor(); street.moveRight(); }
    street.openDoor();
    for (int d = 1; d <= k; d++) {
        for (int s = 0; s < d; s++) street.moveRight();
        bool open = street.isDoorOpen();
        for (int s = 0; s < d; s++) street.moveLeft();
        if (open) return d;
    }
    return 0;
}
