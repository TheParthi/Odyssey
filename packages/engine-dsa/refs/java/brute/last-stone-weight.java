import java.util.*;

class Solution {
    public int solve(int[] stones) {
        List<Integer> left = new ArrayList<>();
        for (int s : stones) left.add(s);
        while (left.size() > 1) {
            Collections.sort(left);
            int y = left.remove(left.size() - 1);
            int x = left.remove(left.size() - 1);
            if (y > x) left.add(y - x);
        }
        return left.size() == 1 ? left.get(0) : 0;
    }
}
