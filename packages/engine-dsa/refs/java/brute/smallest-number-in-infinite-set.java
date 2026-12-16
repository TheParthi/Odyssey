import java.util.*;

class SmallestInfiniteSet {
    private final Set<Integer> gone = new HashSet<>();

    int popSmallest() {
        int x = 1;
        while (gone.contains(x)) x++;
        gone.add(x);
        return x;
    }

    void addBack(int num) {
        gone.remove(num);
    }
}

class Solution {
    public int[] solve(Op[] ops) {
        SmallestInfiniteSet s = new SmallestInfiniteSet();
        List<Integer> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("pop")) out.add(s.popSmallest());
            else s.addBack(o.a1);
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
