import java.util.*;

class Solution {
    public int solve(String directions) {
        int lo = 0, hi = directions.length() - 1;
        while (lo <= hi && directions.charAt(lo) == 'L') lo++;
        while (hi >= lo && directions.charAt(hi) == 'R') hi--;
        int total = 0;
        for (int i = lo; i <= hi; i++) if (directions.charAt(i) != 'S') total++;
        return total;
    }
}
