import java.util.*;

class Solution {
    public String solve(int N) {
        long left = Math.abs((long) N);
        while (left >= 2) left -= 2;
        return left == 0 ? "Even" : "Odd";
    }
}
