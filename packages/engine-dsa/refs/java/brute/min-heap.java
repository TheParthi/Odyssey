import java.util.*;

class Solution {
    public int[] solve(Op[] ops) {
        List<Integer> bag = new ArrayList<>(), out = new ArrayList<>();
        for (Op op : ops) {
            if (op.type.equals("push")) bag.add(op.value);
            else if (bag.isEmpty()) out.add(-1);
            else {
                int m = 0;
                for (int k = 1; k < bag.size(); k++) if (bag.get(k) < bag.get(m)) m = k;
                out.add(bag.remove(m));
            }
        }
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
