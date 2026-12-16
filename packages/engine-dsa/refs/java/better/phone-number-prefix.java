import java.util.*;

class Solution {
    public boolean solve(String[] numbers) {
        String[] sorted = numbers.clone();
        Arrays.sort(sorted);
        for (int i = 0; i + 1 < sorted.length; i++) if (sorted[i + 1].startsWith(sorted[i])) return false;
        return true;
    }
}
