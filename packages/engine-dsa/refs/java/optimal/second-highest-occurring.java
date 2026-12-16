import java.util.*;

class Solution {
    public int solve(int[] nums) {
        Map<Integer, Integer> freq = new HashMap<>();
        for (int x : nums) freq.merge(x, 1, Integer::sum);
        int first = 0, second = 0;
        for (int c : freq.values()) {
            if (c > first) { second = first; first = c; }
            else if (c < first && c > second) second = c;
        }
        int answer = -1;
        for (Map.Entry<Integer, Integer> e : freq.entrySet())
            if (e.getValue() == second && (answer == -1 || e.getKey() < answer)) answer = e.getKey();
        return answer;
    }
}
