import java.util.*;

class Solution {
    public int solve(int[] arr) {
        Set<Integer> seen = new HashSet<>();
        for (int i = 0; i < arr.length; i++) {
            int cur = 0;
            for (int j = i; j < arr.length; j++) { cur |= arr[j]; seen.add(cur); }
        }
        return seen.size();
    }
}
