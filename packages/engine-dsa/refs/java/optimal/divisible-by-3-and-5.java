import java.util.*;

class Solution {
    public String solve(int N) {
        if (N % 15 == 0) return "Both";
        if (N % 3 == 0) return "Three";
        if (N % 5 == 0) return "Five";
        return "None";
    }
}
