import java.util.*;

class Solution {
    public int[] solve(int[] values, int val) {
        return Arrays.stream(values).filter(v -> v != val).toArray();
    }
}
