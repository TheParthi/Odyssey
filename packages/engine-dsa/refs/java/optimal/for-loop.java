import java.util.*;

class Solution {
    public int solve(int low, int high) {
        long count = (long) high - low + 1;
        return (int) (((long) low + high) * count / 2);
    }
}
