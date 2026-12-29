;; y[i][r] = b[r] + dot(w[r], x[i]) for n inputs. All sizes are multiples of 16.
(module (memory (export "m") 1 2048)
 (func (export "mul") (param $x i32) (param $n i32) (param $w i32) (param $b i32) (param $rows i32) (param $cols i32) (param $y i32)
  (local $r i32) (local $wp i32) (local $xp i32) (local $e i32) (local $bp i32)
  (local $s0 v128) (local $s1 v128) (local $s2 v128) (local $s3 v128)
  (loop $i
   (local.set $r (local.get $rows)) (local.set $wp (local.get $w)) (local.set $bp (local.get $b))
   (loop $row
    (local.set $xp (local.get $x)) (local.set $e (i32.add (local.get $x) (i32.shl (local.get $cols) (i32.const 2))))
    (local.set $s0 (v128.const f32x4 0 0 0 0)) (local.set $s1 (local.get $s0)) (local.set $s2 (local.get $s0)) (local.set $s3 (local.get $s0))
    (loop $c
     (local.set $s0 (f32x4.add (local.get $s0) (f32x4.mul (v128.load (local.get $xp)) (v128.load (local.get $wp)))))
     (local.set $s1 (f32x4.add (local.get $s1) (f32x4.mul (v128.load offset=16 (local.get $xp)) (v128.load offset=16 (local.get $wp)))))
     (local.set $s2 (f32x4.add (local.get $s2) (f32x4.mul (v128.load offset=32 (local.get $xp)) (v128.load offset=32 (local.get $wp)))))
     (local.set $s3 (f32x4.add (local.get $s3) (f32x4.mul (v128.load offset=48 (local.get $xp)) (v128.load offset=48 (local.get $wp)))))
     (local.set $wp (i32.add (local.get $wp) (i32.const 64)))
     (br_if $c (i32.lt_u (local.tee $xp (i32.add (local.get $xp) (i32.const 64))) (local.get $e))))
    (local.set $s0 (f32x4.add (f32x4.add (local.get $s0) (local.get $s1)) (f32x4.add (local.get $s2) (local.get $s3))))
    (f32.store (local.get $y) (f32.add (f32.load (local.get $bp)) (f32.add (f32.add (f32x4.extract_lane 0 (local.get $s0)) (f32x4.extract_lane 1 (local.get $s0))) (f32.add (f32x4.extract_lane 2 (local.get $s0)) (f32x4.extract_lane 3 (local.get $s0))))))
    (local.set $y (i32.add (local.get $y) (i32.const 4))) (local.set $bp (i32.add (local.get $bp) (i32.const 4)))
    (br_if $row (local.tee $r (i32.sub (local.get $r) (i32.const 1)))))
   (local.set $x (i32.add (local.get $x) (i32.shl (local.get $cols) (i32.const 2))))
   (br_if $i (local.tee $n (i32.sub (local.get $n) (i32.const 1)))))))
