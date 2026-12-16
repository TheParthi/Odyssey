import java.util.*;

class Solution {
    public int solve(int d) {
        int first = d == 0 ? 10 : d;
        int last = first + 10 * 49;
        return (first + last) * 50 / 2;
    }
}
