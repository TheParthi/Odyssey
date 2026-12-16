import java.util.*;

class Solution {
    public int solve(int[] arr) {
        Set<Integer> present = new HashSet<>();
        for (int x : arr) present.add(x);
        int count = 0;
        for (int x : arr) if (present.contains(x + 1)) count++;
        return count;
    }
}
