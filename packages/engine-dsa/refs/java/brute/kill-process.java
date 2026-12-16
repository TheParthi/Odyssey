import java.util.*;

class Solution {
    public int[] solve(int[] pid, int[] ppid, int kill) {
        List<Integer> dead = new ArrayList<>();
        dead.add(kill);
        boolean grew = true;
        while (grew) {
            grew = false;
            for (int i = 0; i < pid.length; i++) {
                if (dead.contains(ppid[i]) && !dead.contains(pid[i])) {
                    dead.add(pid[i]);
                    grew = true;
                }
            }
        }
        int[] res = new int[dead.size()];
        for (int i = 0; i < res.length; i++) res[i] = dead.get(i);
        return res;
    }
}
