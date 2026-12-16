import java.util.*;

class Solution {
    public String solve(int current) {
        String[] names = { "Red", "Yellow", "Green" };
        return names[(current + 2) % 3];
    }
}
